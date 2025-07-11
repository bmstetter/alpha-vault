import React from "react";

const Header: React.FC = () => {
  return (
    <>
      <div className="staging-banner">
        <i className="fas fa-exclamation-triangle icon-warning"></i>
        <span>
          Staging Version: 1.11.2.7 | Path: 25 | Release: 11.3 | Last Build: 7/10/2025,
          4:00:52 PM
        </span>
      </div>

      <nav className="nav-bar">
        <div className="nav-left">
          <img src="ericksonlogo.png" alt="Erickson Logo" className="logo" />
          <span className="nav-title">QR Code Generator</span>
        </div>

        <div className="nav-right">
          <a href="#" className="nav-link">
            <i className="fas fa-chart-line"></i>Reports
          </a>
          <a href="#" className="nav-link">
            <i className="fas fa-user-shield"></i> Admin
          </a>

          <div className="user-info">
            <span>first-intial.last-name</span>
            <span className="user-status">Logged in</span>
          </div>

          <button className="logout-button">
            <span>Logout</span>
            <i className="fas fa-arrow-right"></i>
          </button>
        </div>
      </nav>

      <div className="green-strip"></div>
    </>
  );
};

export default Header;
