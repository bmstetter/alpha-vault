import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeadset, faHome, faUserShield, faArrowRight, faBan, faBriefcase, faQrcode } from '@fortawesome/free-solid-svg-icons';

// Admin + first-intial.last-name + Logout, Clickable for Later Pages, Refactor
type TopNavBarProps = {
  username: string;
  isLoggedIn: boolean; // add isLoggedIn operation with ? 
                       // to show "Logged in" and "Not Logged in" for Guests
};

const TopNavBar = ({ username, isLoggedIn }: TopNavBarProps) => {
    return(
    <>
    <nav className="nav-bar">
        <div className="nav-left">
          <Image src="/ericksonlogo.png" width="50" height="50" alt="Erickson Senior Living" className="logo" />
          <span className="nav-title">QR Code Generator</span>
        </div>

        <div className="nav-right">
          <Link href ="/" className="nav-link">       
          <FontAwesomeIcon icon={faQrcode} /> Generate New
          </Link>

          <Link href ="/managecodes" className="nav-link">       
          <FontAwesomeIcon icon={faBriefcase} /> Manage QR Codes
          </Link>

          <Link href ="/support" className="nav-link">       
          <FontAwesomeIcon icon={faHeadset} /> Support
          </Link>

          <Link href="/admin" className="nav-link"> 
            <FontAwesomeIcon icon={faUserShield} /> Admin
          </Link>

          <div className="user-info"> 
            <span>{username}</span>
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