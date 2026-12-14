import React from "react";
import type { Metadata } from "next";
import { ReportsClient } from "@/components/ReportsClient";

export const metadata: Metadata = {
  title: "Reports & Analytics",
  description: "Daily Australian Morning Briefings, Migration Intelligence Reports, and Weekly Policy Reviews.",
};

export default function ReportsPage() {
  return <ReportsClient />;
}
