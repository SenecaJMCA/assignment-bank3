const express = require("express");
const router = express.Router();

const { getClients, getAccounts } = require("./db/mongodb");

//Getter function - a helper function that retrieves accoutn information based on the client id
async function loadUserAccounts(username) {
  //storing into variable the clients and accounts from the mongodb database
  const clients = getClients();
  const accounts = getAccounts();

  //storing the object from database that matched the username
  const userDoc = await clients.findOne({ username });
  if (!userDoc) return [];

  //intializing an array to later insert accounts fromt he user
  const accountList = [];

  //passing the user's checquing account info (id, type and balance) from database to the array
  if (userDoc.chequing) {
    const acct = await accounts.findOne({ id: userDoc.chequing });
    if (acct) {
      accountList.push({
        id: acct.id,
        type: acct.type,
        balance: acct.balance,
      });
    }
  }
  //passing the user's savings account info(id, type and balance) from database to the array
  if (userDoc.savings) {
    const acct = await accounts.findOne({ id: userDoc.savings });
    if (acct) {
      accountList.push({
        id: acct.id,
        type: acct.type,
        balance: acct.balance,
      });
    }
  }
  //returning the list of accounts for the client requested by the user
  return accountList;
}

//TRANSACTION
router.post("/transaction", async (req, res) => {
  //storing into variable the clients and accounts from the mongodb database
  //fromt the form in the main account page, store into variables the user,
  // the account number and the action when form is submitted
  const clients = getClients();
  const accounts = getAccounts();
  let user = req.MySession.user;
  let accNumb = req.body.account;
  let action = req.body.action;
  //storing user account info into variable below
  const userAccounts = await loadUserAccounts(req.MySession.user);

  try {
    //Looking for the user accounts in the tables
    const userDoc = await clients.findOne({ username: user });

    //redirecting user if they choose to create a new account
    if (action === "newAccount") {
      //using boolean values to then passed along the rediring method to determine
      // if member will be able to create new accounts if these already exist
      const hasChequing = Boolean(userDoc.chequing);
      const hasSavings = Boolean(userDoc.savings);
      //redenring the register account page with pre-determined info
      return res.render("registerAccpg", {
        data: { user, hasChequing, hasSavings },
      });
    }

    //creating an array to store the existing accounts from the user
    const validAccounts = [];
    if (userDoc.chequing) {
      validAccounts.push(userDoc.chequing.toString());
    }
    if (userDoc.savings) {
      validAccounts.push(userDoc.savings.toString());
    }

    //if account does not contain a number render the account page with an error message
    if (!validAccounts.includes(accNumb)) {
      return res.render("account", {
        user,
        accounts: userAccounts,
        msg: "Invalid account selected",
      });
    }

    //storing the account information into a variable from the accoutn number selected by the user
    const accountDoc = await accounts.findOne({ id: accNumb });
    //if account does not exsit render an error message
    if (!accountDoc) {
      return res.render("account", {
        data: {
          user,
          accounts: userAccounts,
          msg: "Account not found",
        },
      });
    }
    //creating an object to store the account information
    const accData = {
      accNumb: accountDoc.id,
      accType: accountDoc.type,
      accBal: accountDoc.balance,
      user,
    };

    //handling the form submission. Depending of the user selection, the page will be rendered.
    if (action === "balance") {
      return res.render("balancepg", { data: accData });
    }
    if (action === "deposit") {
      return res.render("depositpg", { data: accData });
    }
    if (action === "withdraw") {
      return res.render("withdrawpg", { data: accData });
    }
  } catch (err) {
    console.log("Transaction error", err);
    return res.render("account", { data: { user, msg: "SErver error" } });
  }
});

//DEPOSIT
router.post("/deposit", async (req, res) => {
  //storing into variable the clients and accounts from the mongodb database
  //fromt the form in the main account page, store into variables the user,
  // the account number and the amount when form is submitted
  const clients = getClients();
  const accounts = getAccounts();
  let user = req.MySession.user;
  let accNumb = req.body.account;
  let amount = parseFloat(req.body.amount);

  //validating the amount entered by the user is greater than zero, if not throw an error
  if (amount <= 0) {
    return res.render("depositpg", { data: { msg: "Invalid amount", user } });
  }

  try {
    //Looking for the user accounts in the tables
    const userDoc = await clients.findOne({ username: user });

    //creating an array to store the existing accounts from the user
    const validAccounts = [];
    if (userDoc.chequing) {
      validAccounts.push(userDoc.chequing.toString());
    }
    if (userDoc.savings) {
      validAccounts.push(userDoc.savings.toString());
    }
    //if account does not contain a number render the account page with an error message
    if (!validAccounts.includes(accNumb)) {
      //using helper fn to load and store user accounts into variable
      const userAccounts = await loadUserAccounts(user);
      return res.render("account", {
        data: {
          user,
          accounts: userAccounts,
          msg: "Invalid account selected",
        },
      });
    }

    //update the account by including the new balance amount by using the filtered account number as reference
    await accounts.updateOne({ id: accNumb }, { $inc: { balance: amount } });

    //using helper fn to load and store user accounts into variable
    const userAccounts = await loadUserAccounts(user);

    //return a succesful message that amount has been deposited
    return res.render("account", {
      data: {
        user,
        accounts: userAccounts,
        msg: "Deposit concluded successfully",
      },
    });
  } catch (err) {
    console.log("Deposit error", err);
    return res.render("depositpg", { data: { msg: "Server error" } });
  }
});

// WITHDRAW
router.post("/withdraw", async (req, res) => {
  //storing into variable the clients and accounts from the mongodb database
  //fromt the form in the main account page, store into variables the user,
  // the account number and the amount when form is submitted
  const clients = getClients();
  const accounts = getAccounts();
  let user = req.MySession.user;
  let accNumb = req.body.account;
  let amount = parseFloat(req.body.amount);
  //using helper fn to load and store user accounts into variable
  const userAccounts = await loadUserAccounts(req.MySession.user);

  //validating the amount entered by the user is greater than zero, if not throw an error
  if (amount <= 0) {
    return res.render("withdrawpg", { data: { msg: "Invalid amount", user } });
  }

  try {
    //Looking for the user accounts in the tables
    const userDoc = await clients.findOne({ username: user });

    //creating an array to store the existing accounts from the user
    const validAccounts = [];
    if (userDoc.chequing) {
      validAccounts.push(userDoc.chequing.toString());
    }
    if (userDoc.savings) {
      validAccounts.push(userDoc.savings.toString());
    }
    //if account does not contain a number render the account page with an error message
    if (!validAccounts.includes(accNumb)) {
      return res.render("account", {
        data: {
          user,
          accounts: userAccounts,
          msg: "Invalid account selected",
        },
      });
    }
    //storing into the below variable the object that matches the id account number
    const accountDoc = await accounts.findOne({ id: accNumb });
    //storing the remaining balance from the original amount less the amount entered
    const newBalance = accountDoc.balance - amount;
    //validating if the remaining balance is positive, if not throw an error
    if (newBalance < 0) {
      return res.render("withdrawpg", {
        data: { user, msg: "Insuficient funds" },
      });
    }
    //update the account by including the new balance amount by using the filtered account number as reference
    await accounts.updateOne(
      { id: accNumb },
      { $set: { balance: newBalance } }
    );
    //return a succesful message that amount has been withdraw
    return res.render("account", {
      data: {
        user,
        accounts: userAccounts,
        msg: "Withdraw concluded successfully",
      },
    });
  } catch (err) {
    console.log("Withdraw error", err);
    return res.render("withdrawpg", { data: { msg: "SErver error" } });
  }
});

//NEW ACCOUNT
router.post("/newAccount", async (req, res) => {
  //storing into variable the clients and accounts from the mongodb database
  //fromt the form in the main account page, store into variables the user
  // the account number and the amount when form is submitted
  const clients = getClients();
  const accounts = getAccounts();
  let user = req.MySession.user;
  let accType = req.body.action;
  //using helper fn to load and store user accounts into variable
  const userAccounts = await loadUserAccounts(req.MySession.user);

  try {
    //Looking for the user accounts in the tables
    const userDoc = await clients.findOne({ username: user });

    //certifying that if user has already one type of account, user can not create a new account from the same account type
    if (accType === "Chequing" && userDoc.chequing) {
      return res.render("account", {
        data: {
          user,
          accounts: userAccounts,
          msg: "User already have a Chequing account",
        },
      });
    }
    if (accType === "Savings" && userDoc.savings) {
      return res.render("account", {
        data: {
          user,
          accounts: userAccounts,
          msg: "User already have a Savings account",
        },
      });
    }

    //Reading the last account number and generating the next account number
    const lastAccount = await accounts
      .find({})
      .sort({ id: -1 })
      .limit(1)
      .toArray();

    //storing the last account number into a variable by using a ternary operator
    let lastID = lastAccount.length > 0 ? Number(lastAccount[0].id) : 1000052;
    //increasing the last account number and storing it in a new variable
    let newID = (lastID + 1).toString();
    //creating a new account and inserting it to the table
    await accounts.insertOne({
      id: newID,
      type: accType,
      balance: 0.0,
    });

    //if accoutn type is chequing add new chequing account
    if (accType === "Chequing") {
      await clients.updateOne(
        { username: user },
        { $set: { chequing: newID } }
      );
    }
    //if accoutn type is savings add new savings account
    if (accType === "Savings") {
      await clients.updateOne({ username: user }, { $set: { savings: newID } });
    }

    //if successfull render the main account page with a message informing account has been created
    return res.render("account", {
      data: {
        user,
        accounts: userAccounts,
        msg: `Account ${newID} has been created`,
      },
    });
  } catch (err) {
    console.log("New Account error", err);
    return res.render("account", {
      data: {
        user,
        accounts: userAccounts,
        msg: "SErver error",
      },
    });
  }
});

//seting up the router obj to be a exportable route
module.exports = router;
