import { useEffect, useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import MenuSection from "./components/MenuSection";
import Cart from "./components/Cart";
import Gallery from "./components/Gallery";
import Reviews from "./components/Reviews";
import Reservation from "./components/Reservation";
import Events from "./components/Events";
import Footer from "./components/Footer";

import AdminDashboard from "./pages/AdminDashboard.jsx";
import MenuManagement from "./pages/MenuManagement.jsx";
import OrdersManagement from "./pages/OrdersManagement.jsx";

function App() {
  const [currentHash, setCurrentHash] = useState(window.location.hash);

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentHash(window.location.hash);
    };

    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  if (currentHash === "#admin/menu") {
    return <MenuManagement />;
  }

  if (currentHash === "#admin/orders") {
    return <OrdersManagement />;
  }

  if (currentHash === "#admin") {
    return <AdminDashboard />;
  }

  return (
    <>
      <Navbar />
      <Hero />
      <About />
      <MenuSection />
      <Cart />
      <Gallery />
      <Reviews />
      <Reservation />
      <Events />
      <Footer />
    </>
  );
}

export default App;