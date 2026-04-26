import {Link} from "react-router";

const Navbar = () => {
    return (
        <nav className="navbar">
            <Link to="/">
                <p className="text-2xl font-black tracking-tight">HIREGPT</p>
            </Link>
            <div className="flex flex-row items-center gap-3">
                <Link to="/assessment/new" className="primary-button w-fit">
                    Skill Assessment
                </Link>
                <Link to="/upload" className="primary-button w-fit">
                    Upload Resume
                </Link>
            </div>
        </nav>
    )
}
export default Navbar
