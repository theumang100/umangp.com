import { profile } from "../content.js";

const links = [
  { label: "GitHub", href: profile.github, detail: profile.githubHandle },
  { label: "LinkedIn", href: profile.linkedin, detail: "umangpatel100" },
  { label: "X", href: profile.x, detail: profile.xHandle },
];

function Contact() {
  return (
    <section id="contact">
      <div className="description_container">
        <div className="container">
          <h1>Contact.</h1>
        </div>
      </div>
      <div className="smallinfo_container">
        <div className="container">
          <ul>
            {links.map((link) => (
              <li key={link.label}>
                <a href={link.href} target="_blank" rel="noreferrer noopener me">
                  {link.label}
                </a>
                {" · "}
                {link.detail}
                <span className="sr-only"> (opens in a new tab)</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default Contact;
