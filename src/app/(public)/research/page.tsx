import { redirect } from "next/navigation";

export default function ResearchRedirectPage() {
  redirect("/archive?category=research");
}
