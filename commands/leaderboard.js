const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { getVerifiedSubmissionsByGroup } = require("../services/db");
const { buildLeaderboard, formatLeaderboard } = require("../services/leaderboard");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("Preview the BGMI points table for a group.")
    .addIntegerOption((option) =>
      option
        .setName("group_number")
        .setDescription("Group number to calculate leaderboard for")
        .setRequired(true)
    ),

  async execute(interaction) {
    const groupNumber = interaction.options.getInteger("group_number", true);
    const groupId = interaction.guildId || "dm";

    const submissions = await getVerifiedSubmissionsByGroup(groupId, groupNumber);
    const leaderboard = buildLeaderboard(submissions);
    const message = formatLeaderboard(groupNumber, leaderboard);

    const publishButton = new ButtonBuilder()
      .setCustomId(`publish-pt:${groupNumber}`)
      .setLabel("Publish PT")
      .setStyle(ButtonStyle.Success)
      .setDisabled(leaderboard.length === 0);

    await interaction.reply({
      content: message,
      components: [new ActionRowBuilder().addComponents(publishButton)],
      flags: MessageFlags.Ephemeral,
    });
  },
};
