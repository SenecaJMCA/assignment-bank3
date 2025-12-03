// A PROJECT CREATED BY JAIRO CALDERON for web322 assignment 3
const HTTP_PORT = process.env.PORT || 3000; //Setting up the port

const express = require("express"); // handle routes
const expresshbs = require("express-handlebars"); // handle the template
const path = require("path"); // handle the directory path fuctions
const session = require("client-sessions");
const randomStr = require("randomstring"); //used to handle the creation of random numbers
const { connectToMongo, getClients, getAccounts } = require("./db/mongodb"); //destructing and importing the three functions from file mongodb

const app = express();

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public"))); // adjusting the path for the public folder

//creating connection between the frameworks
app.engine(
  ".hbs",
  expresshbs.engine({
    extname: ".hbs",
    defaultLayout: false,
    layoutsDir: path.join(__dirname, "/views"),
  })
);

app.set("view engine", ".hbs");

//provalemente sera aqui q eu irei inserir o codigo de sessao
let strRandom = randomStr.generate();
app.use(
  session({
    cookieName: "MySession",
    secret: strRandom,
    duration: 5 * 60 * 1000,
    activeDuration: 1 * 60 * 1000,
    httpOnly: true,
    secure: false /*setting it up to false allows the testing from local host*/,
    ephemeral: true,
  })
);

//using route to import the banking fucntions
const bankingRouter = require("./bankingFunctions");
app.use("/", bankingRouter);

//Connecting to database
connectToMongo().then(() => {
  app.listen(HTTP_PORT, () => {
    console.log("Database is ready!");
  });
});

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

//Display the login template
app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/account", async (req, res) => {
  const clients = getClients();
  let userName = req.body.email;
  let pwd = req.body.password;

  try {
    //looking in the db Clients table for the client with the name provided by the user
    const userDoc = await clients.findOne({ username: userName });
    if (!userDoc) {
      return res.render("login", {
        data: { credentials: "Not a registered username!" },
      });
    }
    if (userDoc.password != pwd) {
      return res.render("login", { data: { credentials: "Invalid password" } });
    }
    //if above validations passed, create a session with the name found in the Clients db table
    req.MySession.user = userDoc.username;
    const userAccounts = await loadUserAccounts(userDoc.username);
    return res.render("account", {
      data: { user: userDoc.username, accounts: userAccounts },
    });
  } catch (err) {
    console.log("Login error", err);
    res.render("login", { data: { credentials: "SErver error" } });
  }
});

//adding the functionality to the log out button to return to the login page
app.get("/logout", (req, res) => {
  req.MySession.reset();
  res.render("login");
});

//handles the cancel options in the transactions pages
app.post("/backToAccount", async (req, res) => {
  const user = req.MySession.user;
  const userAccounts = await loadUserAccounts(user);
  res.render("account", {
    data: { user, accounts: userAccounts },
  });
});

//listenign to the dedicated port
let server = app.listen(HTTP_PORT, function () {
  console.log(`Listening to port ${HTTP_PORT}`);
});
