import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAdminAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/admin/dashboard");
    }
  }, [isAuthenticated, navigate]);

  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isValidPassword = (password) => {
    return (
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password) &&
      /[@$!%*?&\-_.,#]/.test(password)
    );
  };

  const validateEmail = () => {
    if (!email.trim()) {
      setErrors((prev) => ({ ...prev, email: "Email harus diisi" }));
      return false;
    }
    if (!isValidEmail(email)) {
      setErrors((prev) => ({ ...prev, email: "Format email tidak valid" }));
      return false;
    }
    setErrors((prev) => ({ ...prev, email: "" }));
    return true;
  };

  const validatePassword = () => {
    if (!password) {
      setErrors((prev) => ({ ...prev, password: "Password harus diisi" }));
      return false;
    }
    if (password.length < 8) {
      setErrors((prev) => ({ ...prev, password: "Password minimal 8 karakter" }));
      return false;
    }
    if (!isValidPassword(password)) {
      setErrors((prev) => ({ ...prev, password: "Format password tidak valid" }));
      return false;
    }
    setErrors((prev) => ({ ...prev, password: "" }));
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setErrors({});

    const isEmailValid = validateEmail();
    const isPasswordValid = validatePassword();

    if (!isEmailValid || !isPasswordValid) {
      return;
    }

    setIsLoading(true);

    try {
      const result = await login(email, password);

      if (!result.success) {
        if (result.message.toLowerCase().includes("email")) {
          setErrors((prev) => ({ ...prev, email: result.message }));
        } else if (result.message.toLowerCase().includes("password")) {
          setErrors((prev) => ({ ...prev, password: result.message }));
        } else {
          setErrors({
            email: result.message,
            password: result.message,
          });
        }
      }
    } catch (error) {
      setErrors({
        email: "Terjadi kesalahan saat login",
        password: "Terjadi kesalahan saat login",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const isButtonDisabled = !email.trim() || password.length < 8 || isLoading;

  return (
    <div className="flex flex-row justify-center w-full min-h-screen overflow-hidden font-nunito bg-white">
      <div className="flex justify-center items-center w-1/2 h-auto">
        <img
          src="/public/assets/ecommerce.jpeg"
          alt="ecommerce"
          className="max-w-[400px] max-h-[400px] w-auto"
        />
      </div>

      <div className="flex flex-col justify-center items-center w-1/2 h-screen">
        <div className="flex flex-col justify-center items-center p-8 px-16 shadow-xl rounded-lg bg-white">
          <div className="flex justify-center items-center mb-8">
            <h1 className="text-4xl font-bold tracking-wider text-nimons-green m-0 font-jakarta">
              wbdpedia
            </h1>
          </div>

          <div className="flex flex-col justify-center items-center mb-10">
            <h2 className="font-bold text-3xl text-gray-800 m-0 mb-2">
              Admin Login
            </h2>
            <h3 className="font-semibold text-lg text-gray-600 m-0">
              Masuk sebagai administrator
            </h3>
          </div>

          <form onSubmit={handleSubmit} className="w-full">
            <div className="flex flex-col gap-3 w-full mb-4">
              <div className="w-full">
                <p className="font-semibold text-sm text-gray-800 mb-1">
                  Email <span className="text-red-600">*</span>
                </p>
                <input
                  type="email"
                  id="admin-login-email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                  }}
                  onBlur={validateEmail}
                  placeholder="Masukkan email..."
                  className={`w-full px-3 py-2 rounded border ${
                    errors.email ? "border-red-600" : "border-gray-400"
                  } font-semibold text-sm text-gray-800 focus:outline-none focus:border-gray-800`}
                  required
                />
                {errors.email && (
                  <div className="text-red-600 font-semibold text-xs mt-1">
                    {errors.email}
                  </div>
                )}
              </div>

              <div className="w-full">
                <p className="font-semibold text-sm text-gray-800 mb-1">
                  Password <span className="text-red-600">*</span>
                </p>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="admin-login-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password)
                        setErrors((prev) => ({ ...prev, password: "" }));
                    }}
                    onBlur={validatePassword}
                    placeholder="Masukkan password..."
                    className={`w-full px-3 py-2 rounded border ${
                      errors.password ? "border-red-600" : "border-gray-400"
                    } font-semibold text-sm text-gray-800 focus:outline-none focus:border-gray-800`}
                    required
                  />
                  <img
                    src={
                      showPassword
                        ? "/public/assets/icons/eye-closed.svg"
                        : "/public/assets/icons/eye.svg"
                    }
                    alt={showPassword ? "hide password" : "show password"}
                    className="absolute top-1/2 right-3 transform -translate-y-1/2 w-5 h-5 cursor-pointer"
                    style={{
                      filter:
                        "invert(34%) sepia(6%) saturate(0%) hue-rotate(175deg) brightness(91%) contrast(87%)",
                    }}
                    onClick={() => setShowPassword(!showPassword)}
                  />
                </div>
                {errors.password && (
                  <div className="text-red-600 font-semibold text-xs mt-1">
                    {errors.password}
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isButtonDisabled}
              className={`w-full px-3 py-2 font-bold text-xl border-none rounded cursor-pointer ${
                isButtonDisabled
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-green-600 text-white hover:bg-green-700 active:bg-green-800"
              }`}
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></span>
                  Masuk...
                </span>
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          <div className="mt-2 text-center">
            <a
              href="/login"
              className="text-[#42B549] hover:text-green-700 font-semibold text-sm"
              onClick={(e) => {
                e.preventDefault();
                window.location.href = "/login";
              }}
            >
              ← Kembali ke halaman login pengguna
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
