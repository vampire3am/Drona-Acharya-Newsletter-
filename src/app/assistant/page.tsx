import React from "react";
import type { Metadata } from "next";
import { AiAssistantClient } from "@/components/AiAssistantClient";

export const metadata: Metadata = {
  title: "AI Research Assistant",
  description: "Grounded Google Gemini research assistant for Australian news, migration policy, visas, and state nominations.",
};

export default function AssistantPage() {
  return <AiAssistantClient />;
}
