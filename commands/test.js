const { SlashCommandBuilder, MessageFlags } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("test")
    .setDescription("Check whether the bot is online."),

  async execute(interaction) {
    await interaction.reply({
      content: "Bot is online and ready to receive submissions.",
      flags: MessageFlags.Ephemeral,
    });
  },
};
