import { Wizard } from "../components/common/Wizard";
import { adminSteps } from "../components/admin/adminSteps";

export function AdminPage() {
  return (
    <div className="page">
      <section className="card">
        <h2>Admin - Location & Slots</h2>
        <Wizard
          steps={adminSteps}
          resetOnComplete={true}
          onComplete={() => {
            // Admin steps already perform mutations in their components.
            // This just provides the wizard flow completion.
            // Keeping it no-op keeps behavior aligned with current UI.
          }}
        />
      </section>
    </div>
  );
}


