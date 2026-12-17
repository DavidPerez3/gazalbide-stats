import { NavLink, useNavigate } from "react-router-dom";
import AppInstall from "./AppInstall.jsx";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef(null);
  useEffect(()=>{if(!isOpen)return;const escape=e=>{if(e.key==="Escape"){setIsOpen(false);toggleRef.current?.focus();}};document.addEventListener("keydown",escape);return()=>document.removeEventListener("keydown",escape);},[isOpen]);
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const link = ({ isActive }) =>
    "nav__link " + (isActive ? "nav__link--active" : "");

  const BASE = import.meta.env.BASE_URL;

  const handleToggle = () => setIsOpen((prev) => !prev);
  const handleLinkClick = () => setIsOpen(false);

  const handleSignOut = async () => {
    await signOut();
    setIsOpen(false);
    navigate("/");
  };

  const isAdmin =
    user && profile?.is_admin === true;

  const toggleClassName =
    "navbar__toggle" + (isOpen ? " navbar__toggle--active" : "");

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <div className="brand">
          <NavLink
            to="/"
            className="flex items-center gap-2"
            onClick={handleLinkClick}
          >
            <img
              src={`${BASE}logo.png`}
              alt="Escudo de Gazalbide CB"
              className="brand__logo cursor-pointer"
            />
            <span className="brand__title">Gazalbide CB</span>
          </NavLink>
        </div>

        <button
          ref={toggleRef}
          className={toggleClassName}
          type="button"
          onClick={handleToggle}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
          aria-controls="site-navigation"
        >
          <span className="navbar__toggle-bar" />
          <span className="navbar__toggle-bar" />
          <span className="navbar__toggle-bar" />
        </button>

        <nav id="site-navigation" aria-label="Navegación principal superior" className={`nav ${isOpen ? "nav--open" : ""}`}>
          <NavLink to="/" className={link} onClick={handleLinkClick}>
            Inicio
          </NavLink>
          <NavLink to="/partidos" className={link} onClick={handleLinkClick}>Partidos</NavLink>
          <NavLink to="/jugadores" className={link} onClick={handleLinkClick}>
            Jugadores
          </NavLink>
          <NavLink to="/ranking" className={link} onClick={handleLinkClick}>
            Ranking
          </NavLink>
          <NavLink to="/compare" className={link} onClick={handleLinkClick}>
            Comparar
          </NavLink>
          <NavLink to="/estadisticas" className={link} onClick={handleLinkClick}>Estadísticas</NavLink>
          {!user && (
            <NavLink to="/login" className={link} onClick={handleLinkClick}>
              Login
            </NavLink>
          )}

          {user && (
            <>
              <NavLink to="/notificaciones" className={link} onClick={handleLinkClick}>
                Avisos
              </NavLink>

              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={link}
                  onClick={handleLinkClick}
                >
                  Admin
                </NavLink>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="nav__link nav__link--button"
              >
                Salir
              </button>
            </>
          )}
          <NavLink to="/ayuda" className={link} onClick={handleLinkClick}>Ayuda</NavLink>
          <AppInstall />
        </nav>
      </div>
    </header>
  );
}
