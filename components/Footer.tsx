import React from "react";
import Link from 'next/link';

type FooterProps = {

};

const Footer = ({}: FooterProps) => {
return (
<>
<footer className="footer-main">
{/* <div className="company-icon-placeholder">Company Icon Placeholder</div> */}
<img src="/ericksonlogo.png" alt="Erickson Senior Living" className="logo" />
<Link href="#" className="footer-tagline">Back to Top</Link>
</footer>


<footer className="footer-bottom">&copy; 2025 Erickson QR CODE. All rights reserved.</footer>
</>
);
};


export default Footer;