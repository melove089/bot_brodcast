
const { Client, GatewayIntentBits, PermissionsBitField } = require('discord.js');
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const prefix = "!";
const logChannelId = "1441234427626917988";

// spam tracking
const messageMap = new Map();
const SPAM_LIMIT = 5;
const SPAM_WINDOW = 10000; // 10 seconds
const TIMEOUT_DURATION = 60 * 1000; // 1 minute

client.on("ready", () => {
    console.log(`Bot Logged in as ${client.user.tag}`);
});

function logEvent(guild, content) {
    const channel = guild.channels.cache.get(logChannelId);
    if (channel) channel.send(content).catch(()=>{});
}

client.on("messageCreate", async (message) => {
    if (message.author.bot) return;

    const member = message.member;

    // --- Anti Spam ---
    if (!member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        const now = Date.now();
        const userId = message.author.id;

        if (!messageMap.has(userId)) {
            messageMap.set(userId, []);
        }

        let timestamps = messageMap.get(userId);
        timestamps.push(now);

        timestamps = timestamps.filter(t => now - t < SPAM_WINDOW);
        messageMap.set(userId, timestamps);

        if (timestamps.length >= SPAM_LIMIT) {
            try {
                await member.timeout(TIMEOUT_DURATION, "Spam protection");
                logEvent(message.guild, `⚠️ العضو ${member.user.tag} تم إعطاءه تايم أوت بسبب سبام.`);
                timestamps.length = 0;
            } catch (e) {
                console.error(e);
            }
        }
    }

    // --- Protection word "تفو" ---
    if (message.content.startsWith("تفـو") || message.content.startsWith("تفو")) {
        const user = message.mentions.members.first();
        if (!user) return message.reply("حدد الشخص: تفو @شخص");

        try {
            await user.ban({ reason: "كلمة تفو - حماية تلقائية" });
            message.reply(`🚫 تم تبنيد ${user.user.username}`);
            logEvent(message.guild, `🚫 تم تبنيد ${user.user.tag} بسبب كلمة تفو من ${message.author.tag}`);
        } catch (err) {
            message.reply("ما قدرت أبند الشخص.");
        }
    }

    // --- Commands ---
    if (!message.content.startsWith(prefix)) return;
    const args = message.content.slice(prefix.length).trim().split(/ +/g);
    const cmd = args.shift()?.toLowerCase();

    if (cmd === "ban") {
        const member = message.mentions.members.first();
        if (!member) return message.reply("حدد الشخص: !ban @user");

        try {
            await member.ban({ reason: "Ban Command" });
            message.reply(`🚫 تم تبنيد ${member.user.username}`);
            logEvent(message.guild, `🚫 Ban: ${member.user.tag} من قبل ${message.author.tag}`);
        } catch (err) {
            message.reply("ما قدرت أبند الشخص.");
        }
    }

    if (cmd === "kick") {
        const member = message.mentions.members.first();
        if (!member) return message.reply("حدد الشخص: !kick @user");

        try {
            await member.kick("Kick Command");
            message.reply(`👢 تم طرد ${member.user.username}`);
            logEvent(message.guild, `👢 Kick: ${member.user.tag} من قبل ${message.author.tag}`);
        } catch (err) {
            message.reply("ما قدرت أطرد الشخص.");
        }
    }

    if (cmd === "mute") {
        const member = message.mentions.members.first();
        if (!member) return message.reply("حدد الشخص: !mute @user");

        let muteRole = message.guild.roles.cache.find(r => r.name === "Muted");
        if (!muteRole) {
            muteRole = await message.guild.roles.create({ name: "Muted" });
            message.guild.channels.cache.forEach(ch => {
                ch.permissionOverwrites.create(muteRole, {
                    SendMessages: false,
                    AddReactions: false
                });
            });
        }

        await member.roles.add(muteRole);
        message.reply(`🔇 تم إعطاء ${member.user.username} ميوت`);
        logEvent(message.guild, `🔇 Mute: ${member.user.tag} من قبل ${message.author.tag}`);
    }

    if (cmd === "unbnall") {
        const bans = await message.guild.bans.fetch();
        let count = 0;

        for (const ban of bans.values()) {
            await message.guild.bans.remove(ban.user.id);
            count++;
        }

        message.reply(`✔️ تم فك الباند عن **${count}** أشخاص.`);
        logEvent(message.guild, `✔️ تم فك الباند عن ${count} أشخاص بواسطة ${message.author.tag}`);
    }
});

client.login("YOUR_TOKEN_HERE");
