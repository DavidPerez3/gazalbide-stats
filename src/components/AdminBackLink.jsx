import { Link } from "react-router-dom";
import "../admin.css";

export default function AdminBackLink() {
  return <Link className="admin-subpage-back" to="/admin">← Volver a Admin</Link>;
}
