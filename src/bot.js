require("dotenv").config();
const { Telegraf, Markup, session } = require("telegraf");
const fs = require("fs");
const path = require("path");

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error("Missing BOT_TOKEN. Copy .env.example to .env and add your BotFather token.");
  process.exit(1);
}
const bot = new Telegraf(token);
bot.use(session());

const DATA_DIR = path.join(__dirname, "..", "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, "[]");

const services = {
  views: { title: "TikTok Views 👀", packages: [{qty: "1,000", price: "—"}, {qty: "5,000", price: "—"}, {qty: "10,000", price: "—"}] },
  likes: { title: "TikTok Likes ❤️", packages: [{qty: "100", price: "—"}, {qty: "500", price: "—"}, {qty: "1,000", price: "—"}] }
};
const money = process.env.CURRENCY || "USD";
const support = (process.env.SUPPORT_USERNAME || "boost_kh_support").replace(/^@/, "");

function readOrders() { try { return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8")); } catch { return []; } }
function saveOrders(rows) { fs.writeFileSync(ORDERS_FILE, JSON.stringify(rows, null, 2)); }
function mainMenu() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("👀 TikTok Views", "service:views"), Markup.button.callback("❤️ TikTok Likes", "service:likes")],
    [Markup.button.callback("📦 My Orders", "myorders"), Markup.button.callback("💬 Support", "support")]
  ]);
}
function isTikTokUrl(value) {
  try {
    const u = new URL(value);
    return ["tiktok.com", "www.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"].includes(u.hostname);
  } catch { return false; }
}

bot.start(async (ctx) => {
  ctx.session = {};
  await ctx.reply(
    "សូមស្វាគមន៍មកកាន់ BOOST KH 🇰🇭\n\nសេវាកម្មផ្សព្វផ្សាយ និងបង្កើនប្រជាប្រិយភាព TikTok នៅកម្ពុជា។\n\nកម្មង់ Views និង Likes តាមដានការកម្មង់ និងទាក់ទងក្រុមការងារជំនួយបាននៅទីនេះ។\n\nសូមជ្រើសរើសសេវាកម្មខាងក្រោម៖",
    mainMenu()
  );
});

bot.action(/^service:(views|likes)$/, async (ctx) => {
  await ctx.answerCbQuery();
  const key = ctx.match[1];
  ctx.session = { service: key };
  const s = services[key];
  const buttons = s.packages.map((p, i) => [Markup.button.callback(`${p.qty} — ${p.price} ${money}`, `package:${i}`)]);
  buttons.push([Markup.button.callback("⬅️ ត្រឡប់ក្រោយ", "home")]);
  await ctx.editMessageText(`អ្នកបានជ្រើសរើស៖ ${s.title}\n\nសូមជ្រើសរើសកញ្ចប់៖`, Markup.inlineKeyboard(buttons));
});

bot.action(/^package:(\d+)$/, async (ctx) => {
  await ctx.answerCbQuery();
  const key = ctx.session?.service;
  const p = services[key]?.packages[Number(ctx.match[1])];
  if (!p) return ctx.reply("សូមចាប់ផ្តើមម្ដងទៀត ដោយចុច /start");
  ctx.session.package = p;
  ctx.session.step = "video";
  await ctx.reply("សូមផ្ញើ Link វីដេអូ TikTok សាធារណៈរបស់អ្នក៖");
});

bot.on("text", async (ctx, next) => {
  const step = ctx.session?.step;
  if (step === "video") {
    const url = ctx.message.text.trim();
    if (!isTikTokUrl(url)) return ctx.reply("Link មិនត្រឹមត្រូវទេ។ សូមផ្ញើ Link TikTok ដែលចាប់ផ្តើមដោយ https://www.tiktok.com/ ឬ vm.tiktok.com/");
    ctx.session.videoUrl = url;
    ctx.session.step = "confirm";
    const key = ctx.session.service;
    const p = ctx.session.package;
    return ctx.reply(
      `សូមពិនិត្យការកម្មង់របស់អ្នក៖\n\nសេវាកម្ម៖ ${services[key].title}\nចំនួន៖ ${p.qty}\nតម្លៃ៖ ${p.price} ${money}\nTikTok Link៖ ${url}\n\nតើអ្នកចង់បញ្ជាក់ការកម្មង់នេះទេ?`,
      Markup.inlineKeyboard([[Markup.button.callback("✅ បញ្ជាក់ការកម្មង់", "confirm")], [Markup.button.callback("❌ បោះបង់", "cancel")]])
    );
  }
  return next();
});

bot.action("confirm", async (ctx) => {
  await ctx.answerCbQuery();
  const s = ctx.session || {};
  if (!s.service || !s.package || !s.videoUrl) return ctx.reply("ព័ត៌មានការកម្មង់មិនពេញលេញទេ។ សូមចាប់ផ្តើមម្ដងទៀតដោយ /start");
  const rows = readOrders();
  const order = {
    id: `BKH-${Date.now().toString().slice(-8)}`,
    userId: ctx.from.id,
    username: ctx.from.username || "",
    service: services[s.service].title,
    quantity: s.package.qty,
    price: s.package.price,
    currency: money,
    videoUrl: s.videoUrl,
    status: "Pending",
    createdAt: new Date().toISOString()
  };
  rows.push(order);
  saveOrders(rows);
  ctx.session = {};
  await ctx.reply(`✅ ការកម្មង់របស់អ្នកត្រូវបានទទួល!\n\nលេខការកម្មង់៖ ${order.id}\nស្ថានភាព៖ Pending\n\nក្រុមការងារនឹងពិនិត្យការកម្មង់របស់អ្នក។`, mainMenu());
  const admin = process.env.ADMIN_CHAT_ID;
  if (admin && /^\d+$/.test(admin)) {
    await bot.telegram.sendMessage(admin, `New BOOST KH order\nID: ${order.id}\nCustomer: @${order.username || "no_username"} (${order.userId})\nService: ${order.service}\nQuantity: ${order.quantity}\nVideo: ${order.videoUrl}\nStatus: Pending`);
  }
});

bot.action("cancel", async (ctx) => {
  await ctx.answerCbQuery("បានបោះបង់");
  ctx.session = {};
  await ctx.reply("ការកម្មង់ត្រូវបានបោះបង់។", mainMenu());
});
bot.action("home", async (ctx) => {
  await ctx.answerCbQuery();
  ctx.session = {};
  await ctx.editMessageText("សូមជ្រើសរើសសេវាកម្ម BOOST KH 🇰🇭", mainMenu());
});
bot.action("myorders", async (ctx) => {
  await ctx.answerCbQuery();
  const rows = readOrders().filter(o => o.userId === ctx.from.id).slice(-10).reverse();
  if (!rows.length) return ctx.reply("អ្នកមិនទាន់មានការកម្មង់ទេ។", mainMenu());
  const lines = rows.map(o => `${o.id} — ${o.service} (${o.quantity}) — ${o.status}`);
  await ctx.reply("📦 ការកម្មង់របស់អ្នក៖\n\n" + lines.join("\n"), mainMenu());
});
bot.action("support", async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.reply(`ត្រូវការជំនួយមែនទេ?\nសូមទាក់ទងក្រុមការងារ៖ @${support}`);
});
bot.command("services", ctx => ctx.reply("សូមជ្រើសរើសសេវាកម្ម៖", mainMenu()));
bot.command("order", ctx => ctx.reply("សូមចុចសេវាកម្មដែលអ្នកចង់កម្មង់៖", mainMenu()));
bot.command("myorders", async (ctx) => {
  const rows = readOrders().filter(o => o.userId === ctx.from.id).slice(-10).reverse();
  if (!rows.length) return ctx.reply("អ្នកមិនទាន់មានការកម្មង់ទេ។");
  return ctx.reply(rows.map(o => `${o.id} — ${o.service} — ${o.status}`).join("\n"));
});
bot.command("help", ctx => ctx.reply("សូមចុច /start ដើម្បីមើលសេវាកម្ម ឬ /support ដើម្បីទាក់ទងក្រុមការងារ។"));
bot.command("support", ctx => ctx.reply(`ទាក់ទងក្រុមការងារ៖ @${support}`));

bot.launch().then(() => console.log("BOOST KH bot is running."));
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
