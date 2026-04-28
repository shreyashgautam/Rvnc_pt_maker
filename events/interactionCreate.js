const { MessageFlags } = require("discord.js");
const { saveSubmission } = require("../services/db");
const submissionSessions = require("../services/submissionSessions");

function parseInteger(value) {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }

  return Number.parseInt(value, 10);
}

module.exports = {
  name: "interactionCreate",

  async execute(interaction, client) {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);

      if (!command) {
        await interaction.reply({
          content: "That command is not registered on this bot.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(`Command execution failed for /${interaction.commandName}:`, error);

        const payload = {
          content: "Something went wrong while running that command.",
          flags: MessageFlags.Ephemeral,
        };

        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(payload);
        } else {
          await interaction.reply(payload);
        }
      }

      return;
    }

    if (!interaction.isModalSubmit()) {
      return;
    }

    if (!interaction.customId.startsWith("submit-modal:")) {
      return;
    }

    const sessionId = interaction.customId.split(":")[1];
    const session = submissionSessions.get(sessionId);

    if (!session || session.userId !== interaction.user.id) {
      await interaction.reply({
        content: "This submission session expired. Please run /submit again.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const teamName = interaction.fields.getTextInputValue("team_name").trim();
    const kills = parseInteger(interaction.fields.getTextInputValue("kills"));
    const position = parseInteger(interaction.fields.getTextInputValue("position"));

    if (!teamName) {
      await interaction.reply({
        content: "Team Name is required.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (kills === null) {
      await interaction.reply({
        content: "Kills must be a valid number.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (position === null || position < 1 || position > 25) {
      await interaction.reply({
        content: "Position must be a number between 1 and 25.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    try {
      await saveSubmission({
        group_id: session.groupId,
        team_name: teamName,
        kills,
        position,
        image_url: session.imageUrl,
      });

      submissionSessions.delete(sessionId);

      await interaction.reply({
        content: "Submission received. Verification pending.",
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error("Failed to save submission:", error);

      await interaction.reply({
        content: error.message.includes("SUPABASE")
          ? error.message
          : "Submission could not be saved right now. Please try again.",
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
