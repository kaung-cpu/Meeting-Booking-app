import { Link } from "react-router-dom";
import FadeContent from "../components/FadeContents";

export default function WelcomePage() {
  return (
    <div className="page" style={{ textAlign: "center", padding: "60px 20px" }}>
      <FadeContent
        duration={800}
        delay={0}
        blur={true}
      >
        <div className="card" style={{ maxWidth: 800, margin: "0 auto", padding: "60px 40px", boxShadow: "0 4px 10px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)" }}>
          <FadeContent
            duration={600}
            delay={300}
          >
            <h1 style={{ fontSize: "48px", marginBottom: "20px", color: "var(--text-h)" }}>
              Welcome to Meeting Booking
            </h1>
          </FadeContent>
          
          <FadeContent
            duration={600}
            delay={600}
          >
            <p style={{ fontSize: "20px", marginBottom: "40px", lineHeight: "1.6", opacity: 0.9 }}>
              Schedule and manage your meetings with ease. Our intuitive booking system makes it simple to organize your time and collaborate with others.
            </p>
          </FadeContent>

          <FadeContent
            duration={600}
            delay={900}
          >
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "20px", marginBottom: "40px" }}>
              <FadeContent
                duration={500}
                delay={1200}
              >
                <div className="card" style={{ padding: "30px", textAlign: "center", background: "color-mix(in srgb, var(--accent-bg) 20%, transparent)" }}>
                  <h3 style={{ marginBottom: "15px", color: "var(--text-h)" }}>📅 Easy Booking</h3>
                  <p style={{ opacity: 0.8, lineHeight: "1.5" }}>
                    Step-by-step booking process with intuitive interface
                  </p>
                </div>
              </FadeContent>
              
              <FadeContent
                duration={500}
                delay={1400}
              >
                <div className="card" style={{ padding: "30px", textAlign: "center", background: "color-mix(in srgb, #22c55e 20%, transparent)" }}>
                  <h3 style={{ marginBottom: "15px", color: "var(--text-h)" }}>📊 Calendar View</h3>
                  <p style={{ opacity: 0.8, lineHeight: "1.5" }}>
                    Visual calendar to see all your meetings at a glance
                  </p>
                </div>
              </FadeContent>
              
              <FadeContent
                duration={500}
                delay={1600}
              >
                <div className="card" style={{ padding: "30px", textAlign: "center", background: "color-mix(in srgb, #3b82f6 20%, transparent)" }}>
                  <h3 style={{ marginBottom: "15px", color: "var(--text-h)" }}>👥 Team Collaboration</h3>
                  <p style={{ opacity: 0.8, lineHeight: "1.5" }}>
                    Invite team members and manage group meetings
                  </p>
                </div>
              </FadeContent>
            </div>
          </FadeContent>

          <FadeContent
            duration={600}
            delay={1800}
          >
            <div className="actions" style={{ justifyContent: "center", gap: "20px", flexWrap: "wrap" }}>
              <FadeContent
                duration={400}
                delay={2100}
              >
                <Link className="btn primary" to="/booking" style={{ fontSize: "18px", padding: "15px 30px" }}>
                  Book a Meeting
                </Link>
              </FadeContent>
              <FadeContent
                duration={400}
                delay={2200}
              >
                <Link className="btn" to="/calendar" style={{ fontSize: "18px", padding: "15px 30px" }}>
                  View Calendar
                </Link>
              </FadeContent>
              <FadeContent
                duration={400}
                delay={2300}
              >
                <Link className="btn" to="/login" style={{ fontSize: "18px", padding: "15px 30px" }}>
                  Sign In
                </Link>
              </FadeContent>
            </div>
          </FadeContent>

          <FadeContent
            duration={600}
            delay={2400}
          >
            <div style={{ marginTop: "40px", paddingTop: "30px", borderTop: "1px solid var(--border)" }}>
              <p style={{ opacity: 0.7, fontSize: "14px" }}>
                New to our platform? <Link to="/register" style={{ color: "var(--accent-border)" }}>Create an account</Link> to get started.
              </p>
            </div>
          </FadeContent>
        </div>
      </FadeContent>
    </div>
  );
}
