import { Link } from "react-router-dom";
import { projects } from "../content.js";

function Projects() {
  return (
    <section id="projects">
      <div className="description_container">
        <div className="container">
          <h1>Projects.</h1>
          <p>Three public repositories.</p>
        </div>
      </div>
      <div className="about_me_info">
        <div className="container">
          {projects.map((project) => (
            <article className="role_block" key={project.name}>
              <h2>
                <a href={project.url} target="_blank" rel="noreferrer noopener">
                  {project.name}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </h2>
              {project.languages.length > 0 && (
                <p>
                  <b>Languages:</b> {project.languages.join(", ")}
                </p>
              )}
              {project.description && <p>{project.description}</p>}
              {project.walkthrough && (
                <p>
                  <Link to={project.walkthrough}>Walkthrough</Link>
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Projects;
