import { WrappedView } from "@/components/wrapped-view";
import "./wrapped.css";

export const dynamic = "force-dynamic";

export default function WrappedPage() {
  return <WrappedView rssEnabled={process.env.RSS_ENABLED !== "false"} tmdbEnabled={Boolean(process.env.TMDB_API_READ_ACCESS_TOKEN)} currentYear={new Date().getFullYear()}/>;
}
