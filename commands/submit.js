const {
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
} = require("discord.js");
const submissionSessions = require("../services/submissionSessions");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("submit")
    .setDescription("Submit your team result screenshot for verification.")
    .addAttachmentOption((option) =>
      option
        .setName("screenshot")
        .setDescription("BGMI result screenshot")
        .setRequired(true)
    ),

  async execute(interaction) {
    const screenshot = interaction.options.getAttachment("screenshot", true);

    if (!screenshot.contentType || !screenshot.contentType.startsWith("image/")) {
      await interaction.reply({
        content: "Please upload a valid image file as the screenshot.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const sessionId = submissionSessions.create({
      userId: interaction.user.id,
      groupId: interaction.guildId || "dm",
      imageUrl: screenshot.url,
      attachmentName: screenshot.name,
    });

    const modal = new ModalBuilder()
      .setCustomId(`submit-modal:${sessionId}`)
      .setTitle("Match Submission");

    const teamNameInput = new TextInputBuilder()
      .setCustomId("team_name")
      .setLabel("Team Name")
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setMaxLength(100)
      .setPlaceholder("Enter your team name");

    const killsInput = new TextInputBuilder()
      .setCustomId("kills")
      .setLabel("Kills")
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setMaxLength(3)
      .setPlaceholder("e.g. 6");

    const positionInput = new TextInputBuilder()
      .setCustomId("position")
      .setLabel("Position")
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setMaxLength(2)
      .setPlaceholder("1 to 25");

    modal.addComponents(
      new ActionRowBuilder().addComponents(teamNameInput),
      new ActionRowBuilder().addComponents(killsInput),
      new ActionRowBuilder().addComponents(positionInput)
    );

    await interaction.showModal(modal);
  },
};
