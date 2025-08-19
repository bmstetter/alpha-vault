"use client"

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeadset, faUserShield, faArrowRight, faBriefcase, faQrcode, faUser, faTableColumns, faPlus } from "@fortawesome/free-solid-svg-icons";

type TopNavBarProps = {
  username: string;
  isLoggedIn: boolean;
  isAdmin?: boolean;
  onLogout?: () => void;     
};

export default function TopNavBar({ username, isLoggedIn, isAdmin = false, onLogout,}: TopNavBarProps) {
  return (
    <>
      <nav className="nav-bar">
        <div className="nav-left">
          <Image
            src="/ericksonlogo.png"
            width={50}
            height={50}
            alt="Erickson Senior Living"
            className="logo"
          />
          <span className="nav-title">QR Code Generator</span>
        </div>

        <div className="nav-right">
          <Link href="/" className="nav-link">
            <FontAwesomeIcon icon={faTableColumns} fixedWidth style={{ lineHeight: 1 }} />
            <span className="link-text">Dashboard</span>
          </Link>

          {/* <Link href="/generatenew" className="nav-link">
            <FontAwesomeIcon icon={faPlus} fixedWidth style={{ lineHeight: 1 }} />
            <span className="link-text">New</span>
          </Link>

          <Link href="/managecodes" className="nav-link">
            <FontAwesomeIcon icon={faBriefcase} fixedWidth style={{ lineHeight: 1 }} />
            <span className="link-text">Manage QR Codes</span>
          </Link> */}

          {/* <Link href="/support" className="nav-link">
            <FontAwesomeIcon icon={faHeadset} fixedWidth style={{ lineHeight: 1 }} />
            <span className="link-text">Support</span>
          </Link> */}

          {isAdmin ? (
            <Link href="/admin" className="nav-link">
              <FontAwesomeIcon icon={faUserShield} fixedWidth style={{ lineHeight: 1 }} />
              <span className="link-text">Admin</span>
            </Link>
          ) : (
            <Link href="/account" className="nav-link">
              <FontAwesomeIcon icon={faUser} fixedWidth style={{ lineHeight: 1 }} />
              <span className="link-text">Account</span>
            </Link>
          )}

          <div className="user-info">
            <span>{username}</span>
            <span className="user-status">{isLoggedIn ? "Logged in" : "Guest"}</span>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={() => onLogout?.()}
            aria-label="Log out"
          >
            <span>Logout</span>
            <FontAwesomeIcon icon={faArrowRight} fixedWidth style={{ lineHeight: 1 }} />
          </button>
        </div>
      </nav>

      <div className="green-strip" />
    </>
  );
}