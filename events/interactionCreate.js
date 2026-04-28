const { MessageFlags, PermissionFlagsBits } = require("discord.js");
const {
  createSubmission,
  getVerifiedSubmissionsByGroup,
  updateSubmissionVerification,
} = require("../services/db");
const {
  buildLeaderboard,
  formatLeaderboard,
} = require("../services/leaderboard");
const submissionSessions = require("../services/submissionSessions");
const { verifySubmission } = require("../services/verification");

function isUnknownInteractionError(error) {
  return error?.code === 10062 || error?.rawError?.code === 10062;
}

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

        if (isUnknownInteractionError(error)) {
          console.warn(
            `Interaction expired before /${interaction.commandName} could respond. Ask the user to run the command again.`
          );
          return;
        }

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

    if (interaction.isButton()) {
      if (!interaction.customId.startsWith("publish-pt:")) {
        return;
      }

      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
        await interaction.reply({
          content: "Only moderators can publish the points table.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      const groupNumber = Number.parseInt(interaction.customId.split(":")[1], 10);
      const groupId = interaction.guildId || "dm";

      try {
        const submissions = await getVerifiedSubmissionsByGroup(groupId, groupNumber);
        const leaderboard = buildLeaderboard(submissions);

        if (leaderboard.length === 0) {
          await interaction.reply({
            content: "No verified submissions found for this group yet.",
            flags: MessageFlags.Ephemeral,
          });
          return;
        }

        const message = formatLeaderboard(groupNumber, leaderboard);

        await interaction.channel.send({
          content: message,
        });

        await interaction.reply({
          content: `Points table published for Group ${groupNumber}.`,
          flags: MessageFlags.Ephemeral,
        });
      } catch (error) {
        console.error("Failed to publish points table:", error);
        await interaction.reply({
          content: "Could not publish the points table right now.",
          flags: MessageFlags.Ephemeral,
        });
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

    if (
      !session.contentType ||
      !session.contentType.toLowerCase().startsWith("image/")
    ) {
      await interaction.reply({
        content: "Please upload a valid image file as the screenshot.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const teamName = interaction.fields.getTextInputValue("team_name").trim();
    const groupNumber = parseInteger(
      interaction.fields.getTextInputValue("group_number")
    );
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

    if (groupNumber === null || groupNumber < 1 || groupNumber > 100) {
      await interaction.reply({
        content: "Group Number must be a valid number between 1 and 100.",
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
      await interaction.deferReply({
        flags: MessageFlags.Ephemeral,
      });

      const submission = await createSubmission({
        group_id: session.groupId,
        group_number: groupNumber,
        team_name: teamName,
        kills,
        position,
        image_url: session.imageUrl,
      });

      const verification = await verifySubmission({
        imageUrl: session.imageUrl,
        submittedKills: kills,
        submittedPosition: position,
      });

      await updateSubmissionVerification(submission.id, verification.verified);
      submissionSessions.delete(sessionId);

      if (verification.status === "verified") {
        await interaction.editReply("✅ Verified successfully");
        return;
      }

      if (verification.status === "mismatch") {
        await interaction.editReply(
          `❌ Verification failed for ${submission.team_name} (Group ${submission.group_number}). OCR detected ${verification.detectedKills ?? "unknown"} kills and position ${verification.detectedPosition ?? "unknown"}. Contact a mod for manual verification.`
        );
        return;
      }

      if (verification.status === "position_not_found") {
        await interaction.editReply(
          `Submission saved for ${submission.team_name} (Group ${submission.group_number}), but OCR could not read the match position. Contact a mod for manual verification.`
        );
        return;
      }

      if (verification.status === "kills_not_found") {
        await interaction.editReply(
          `Submission saved for ${submission.team_name} (Group ${submission.group_number}), but OCR could not read the kills correctly. Contact a mod for manual verification.`
        );
        return;
      }

      await interaction.editReply(
        `Submission saved for ${submission.team_name} (Group ${submission.group_number}), but OCR could not verify the screenshot. Contact a mod for manual verification.`
      );
    } catch (error) {
      console.error("Failed to save submission:", error);

      const payload = {
        content: error.message.includes("SUPABASE")
          ? error.message
          : "Submission could not be saved right now. Please try again.",
        flags: MessageFlags.Ephemeral,
      };

      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(payload.content);
      } else {
        await interaction.reply(payload);
      }
    } finally {
      submissionSessions.delete(sessionId);
    }
  },
};
