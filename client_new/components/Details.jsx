import { FaEye, FaWaveSquare } from "react-icons/fa";
import { GiLips } from "react-icons/gi";

const Details = () => {
  return (
    <section className="auth-feature-container">
      <div className="details-content-wrapper">
        <div className="section-navigation">
          <span className="section-caption">Feature Matrix</span>
        </div>

        <h2 className="main-title">
          <span>Test Authentication</span> with practical user workflows
        </h2>

        <p className="main-subtitle">
          Three focused modules help you validate core account behavior quickly and clearly.
        </p>

        <div className="modality-grid">
          <article className="modality-card">
            <div className="card-number">01</div>
            <div className="icon-wrapper icon-eye"><FaEye /></div>
            <h3 className="card-title">Identity Flow</h3>
            <p className="card-description">
              Register users and verify email ownership before granting full access to protected routes.
            </p>
            <div className="card-tags">
              <span>Registration</span>
              <span>Email verification</span>
            </div>
          </article>

          <article className="modality-card">
            <div className="card-number">02</div>
            <div className="icon-wrapper icon-lips"><GiLips /></div>
            <h3 className="card-title">Access Control</h3>
            <p className="card-description">
              Use guarded pages and role checks to restrict access and redirect unauthorized users.
            </p>
            <div className="card-tags">
              <span>Route guards</span>
              <span>Role-based access</span>
            </div>
          </article>

          <article className="modality-card">
            <div className="card-number">03</div>
            <div className="icon-wrapper icon-audio"><FaWaveSquare /></div>
            <h3 className="card-title">Recovery and Session</h3>
            <p className="card-description">
              Validate forgot-password OTP flow and session refresh behavior in a dedicated playground.
            </p>
            <div className="card-tags">
              <span>Password reset</span>
              <span>Session checks</span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};

export default Details;
