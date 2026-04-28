const {
  SlashCommandBuilder,
  MessageFlags,
  PermissionFlagsBits,
} = require("discord.js");
const {
  getLatestSubmissionByTeamAndGroup,
  updateSubmissionVerification,
} = require("../services/db");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("manualverify")
    .setDescription("Manually verify a submission after moderator review.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((option) =>
      option
        .setName("team_name")
        .setDescription("Team name to search")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("group_number")
        .setDescription("Group number for the team")
        .setRequired(true)
    )
    .addBooleanOption((option) =>
      option
        .setName("verified")
        .setDescription("Set true to verify, false to reject")
        .setRequired(true)
    ),

  async execute(interaction) {
    const teamName = interaction.options.getString("team_name", true).trim();
    const groupNumber = interaction.options.getInteger("group_number", true);
    const verified = interaction.options.getBoolean("verified", true);

    try {
      const submission = await getLatestSubmissionByTeamAndGroup(
        teamName,
        groupNumber
      );

      if (!submission) {
        await interaction.reply({
          content: `No submission found for ${teamName} in Group ${groupNumber}.`,
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const updatedSubmission = await updateSubmissionVerification(
        submission.id,
        verified
      );

      await interaction.reply({
        content: verified
          ? `${updatedSubmission.team_name} from Group ${updatedSubmission.group_number} has been manually verified.`
          : `${updatedSubmission.team_name} from Group ${updatedSubmission.group_number} has been marked as not verified.`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error("Manual verification failed:", error);

      await interaction.reply({
        content: "Manual verification failed. Please try again.",
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
