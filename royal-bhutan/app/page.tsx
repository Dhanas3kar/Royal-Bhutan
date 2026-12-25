import { listDrawSlots, queryResults } from "@/lib/excel-db";
import { getTodayYMD } from "@/lib/utils";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const today = getTodayYMD();
  const [draws, initialData] = await Promise.all([
    listDrawSlots(true),
    queryResults({ date: today, limit: 200 }),
  ]);

  return (
    <HomeClient
      initialDate={today}
      initialDraws={draws}
      initialResults={initialData.results}
    />
  );
}
