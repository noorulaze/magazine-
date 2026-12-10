import { redirect } from "next/navigation";

export default function PoetryRedirectPage() {
  redirect("/archive?category=poetry");
}
