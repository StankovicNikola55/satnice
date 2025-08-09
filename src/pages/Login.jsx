// src/pages/Login.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function Login() {
  const [email, setEmail] = useState("");
  const [lozinka, setLozinka] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !lozinka) {
      setError("Unesite email i lozinku.");
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email, lozinka);
      navigate("/satnice"); // ✅ preusmerenje
    } catch (err) {
      setError("Greška pri prijavi: " + err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 text-white">
      <form
        onSubmit={handleSubmit}
        className="bg-gray-800 p-8 rounded-xl shadow-lg w-full max-w-md space-y-6"
      >
        <h2 className="text-2xl font-bold text-center">Prijava</h2>

        <div>
          <label className="block mb-1 text-sm font-medium">Email</label>
          <Input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tvoj@email.com"
            className="bg-gray-700 text-white"
            required
          />
        </div>

        <div>
          <label className="block mb-1 text-sm font-medium">Lozinka</label>
          <Input
            type="password"
            autoComplete="current-password"
            value={lozinka}
            onChange={(e) => setLozinka(e.target.value)}
            placeholder="********"
            className="bg-gray-700 text-white"
            required
          />
        </div>

        {error && (
          <div className="text-red-500 text-sm text-center">{error}</div>
        )}

        <Button type="submit" className="w-full dark:bg-blue-600">
          Prijavi se
        </Button>
      </form>
    </div>
  );
}
