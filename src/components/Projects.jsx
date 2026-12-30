import { Link } from "react-router-dom";
import { projects } from "../content.js";

function Projects() {
  return (
    <section id="projects">
      <div className="description_container">
        <div className="container">
          <h1>Projects.</h1>
        </div>
      </div>
      <div className="about_me_info">
        <div className="container">
          {projects.map((project) => (
            <article className="role_block" key={project.name}>
              <h2>{project.title}</h2>
              <p className="project_slug">{project.name}</p>
              {project.languages.length > 0 && (
                <p>
                  <b>Languages:</b> {project.languages.join(", ")}
                </p>
              )}
              {project.description && <p>{project.description}</p>}
              <div className="project_actions">
                {project.walkthrough && (
                  <Link className="github_button github_button_secondary" to={project.walkthrough}>
                    Walkthrough
                  </Link>
                )}
                <a
                  className="github_button"
                  href={project.url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  View on GitHub
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Projects;
