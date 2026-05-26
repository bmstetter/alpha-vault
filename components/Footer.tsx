import React from "react";
import Link from "next/link";
import Image from "next/image";

const Footer = () => {
  return (
    <>
      <footer className="footer-main">
        <Image
          src="/ericksonlogo.png"
          width="50"
          height="50"
          alt="Erickson Senior Living"
          className="logo"
        />
        <Link href="#" className="footer-tagline">
          Back to Top
        </Link>
      </footer>

      <footer className="footer-bottom">
        &copy; 2025 Erickson Senior Living Content Hub. All rights reserved.
      </footer>
    </>
  );
};

export default Footer;
