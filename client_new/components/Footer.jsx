const getCurrentYear = () => new Date().getFullYear();

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-row">
        <span>&copy; {getCurrentYear()} Secure Auth Lab. All rights reserved.</span>
        <a
          href="/documentation"
          className="privacy-policy-url"
          target="_blank"
          rel="noopener noreferrer"
        >
          Privacy Policy
        </a>
      </div>
    </footer>
  );
};

export default Footer;
