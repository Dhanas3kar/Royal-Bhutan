import type { Metadata } from "next";
import { WinningHistory } from "@/components/WinningHistory";

export const metadata: Metadata = {
  title: "History",
  description:
    "Browse, search, and download past Royal Bhutan 5-digit lottery results.",
};

export default function HistoryPage() {
  return <WinningHistory pageSize={25} />;
}
