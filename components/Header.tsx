import React from "react";
import "../app/app.css";

const Header: React.FC = () => {
return (
<header className="header">
<img
src="https://placehold.co/150x40/000000/FFFFFF?text=Delinea"
alt="Delinea Logo"
className="delinea-logo"
/>
<p className="header-subtitle">Securing identities at every interaction</p>
</header>
);
};

export default Header;
