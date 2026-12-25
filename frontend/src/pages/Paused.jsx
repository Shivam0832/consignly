import { useEffect } from "react";
import { Link } from "react-router-dom";
import PublicNav from "../components/PublicNav";
import { REPO_URL } from "../config";

/** Shown for every page that needs the API while the hosted backend is off. */
export default function Paused() {
  useEffect(() => { document.title = "Live demo paused · Consignly"; }, []);
  return (
    <div className="public">
      <PublicNav />
      <main className="track-page">
        <h1 style={{ fontSize: "clamp(28px, 4vw, 40px)" }}>The live demo is paused</h1>
        <p className="muted" style={{ marginTop: 12, maxWidth: "58ch" }}>
          Consignly is a portfolio project. Its API has used up its free hosting hours, so signing in, booking
          and tracking are switched off for now. The code is all public, and the full app runs on your
          own computer in a few minutes.
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary btn-lg" href={`${REPO_URL}#quick-start-local`}>Run it locally</a>
          <a className="btn btn-ghost btn-lg" href={`${REPO_URL}#screenshots`}>See screenshots</a>
          <Link className="btn btn-quiet btn-lg" to="/">Back to home</Link>
        </div>
      </main>
    </div>
  );
}
