import { profile } from "../content.js";

function Hero() {
  return (
    <div className="intro_container" id="top">
      <div className="container intro_inner">
        <h1>Umang Patel</h1>
        <p className="intro_copy">{profile.intro}</p>
        <div className="intro_actions">
          <a className="github_button" href={profile.github} target="_blank" rel="noreferrer noopener me">
            GitHub
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a className="github_button" href={profile.x} target="_blank" rel="noreferrer noopener me">
            X
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default Hero;
