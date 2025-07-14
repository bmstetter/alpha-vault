import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChartLine,
  faUserSlash,
  faShoppingCart,
  faHome,
  faUserShield,
  faArrowRight,
} from '@fortawesome/free-solid-svg-icons';





const TopNavBar: React.FC = () => {
    return(
    <>
    <nav className="nav-bar">
        <div className="nav-left">
          <img src="/ericksonlogo.png" alt="Erickson Logo" className="logo" />
          <span className="nav-title">QR Code Generator</span>
        </div>

        <div className="nav-right">
          <a href="#" className="nav-link">       
          <FontAwesomeIcon icon={faChartLine} /> Reports
          </a>

          <a href="#" className="nav-link">
            <FontAwesomeIcon icon={faUserSlash} /> Opt Out
          </a>

          <a href="#" className="nav-link">
            <FontAwesomeIcon icon={faShoppingCart} /> Bought List
          </a>

          <a href="#" className="nav-link">
            <FontAwesomeIcon icon={faHome} /> House List
          </a>

          <a href="#" className="nav-link">
            <FontAwesomeIcon icon={faUserShield} /> Admin
          </a>

          <div className="user-info">
            <span>first-intial.last-name</span>
            <span className="user-status">Logged in</span>
          </div>


          <button className="logout-button">
            <span>Logout</span>
            <FontAwesomeIcon icon={faArrowRight} />
          </button>
        </div>
      </nav>

      {/* Green Strip */}
      <div className="green-strip"></div>
</>
  );
};

export default TopNavBar;