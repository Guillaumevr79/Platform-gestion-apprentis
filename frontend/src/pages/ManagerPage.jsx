import { RoleHome } from "../components/dashboard/RoleHome.jsx";
import TutorApprentis from "../components/dashboard/TutorApprentis.jsx";
import { ResourceList } from "../components/resources/ResourceList.jsx";

export function ManagerPage() {
  return (
    <>
      <RoleHome />
      <section className="dashboard-grid">
        <div className="panel">
          <TutorApprentis />
        </div>
        <div className="panel">
          <ResourceList />
        </div>
      </section>
    </>
  );
}
