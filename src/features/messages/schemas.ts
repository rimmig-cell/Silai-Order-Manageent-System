import { z } from "zod";

import { MAX_MESSAGE_LENGTH } from "@/features/messages/constants";

export const messageBodySchema = z
  .string()
  .trim()
  .min(1, "Type a message first.")
  .max(MAX_MESSAGE_LENGTH, `Keep messages under ${MAX_MESSAGE_LENGTH} characters.`);

export const customerIdSchema = z.uuid();
