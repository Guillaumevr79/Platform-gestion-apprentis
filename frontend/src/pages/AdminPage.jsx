import { RoleHome } from "../components/dashboard/RoleHome.jsx";
import { ResourceList } from "../components/resources/ResourceList.jsx";

export function AdminPage() {
  return (
    <>
      <RoleHome />
      <ResourceList />
    </>
  );
}
