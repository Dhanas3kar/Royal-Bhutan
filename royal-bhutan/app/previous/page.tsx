import { redirect } from "next/navigation";

export default function PreviousRedirectPage() {
  redirect("/history");
}
