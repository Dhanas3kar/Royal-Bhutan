import type { Metadata } from "next";
import { MonthlyChart } from "@/components/MonthlyChart";

export const metadata: Metadata = {
  title: "Charts",
  description: "Monthly date-wise and draw-wise Royal Bhutan 5-digit result chart.",
};

export default function ChartsPage() {
  return (
    <div className="w-full">
      <MonthlyChart />
    </div>
  );
}
