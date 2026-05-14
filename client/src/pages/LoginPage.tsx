import { useMutation } from "@apollo/client/react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { LOGIN } from "../graphql/auth";
import AnimatedContent from "../components/AnimatedContent";
import { useEffect } from "react";

type FormValues = {
  email: string;
  password: string;
  rememberMe: boolean;
};

export function LoginPage() {
  const navigate = useNavigate();
  const [login, state] = useMutation(LOGIN);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
    setValue,
  } = useForm<FormValues>({
    defaultValues: { email: "", password: "", rememberMe: false },
  });

  // Load saved credentials on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('savedEmail');
    const savedPassword = localStorage.getItem('savedPassword');
    const rememberMe = localStorage.getItem('rememberMe') === 'true';
    
    if (savedEmail && rememberMe) {
      setValue('email', savedEmail);
      setValue('rememberMe', true);
      if (savedPassword) {
        setValue('password', savedPassword);
      }
    }
  }, [setValue]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      // Debug: Log what we're sending
      console.log('Login attempt:', { 
        email: values.email, 
        password: values.password,
        passwordLength: values.password.length,
        emailTrimmed: values.email.trim()
      });
      
      // Only send email and password to the mutation
      const res = await login({ 
        variables: { 
          email: values.email.trim(), 
          password: values.password.trim() 
        } 
      });
      const token = (res.data as { login?: { token?: string } } | undefined)?.login
        ?.token;
      if (!token) throw new Error("Login failed");
      
      localStorage.setItem("token", token);
      
      // Handle remember me functionality
      if (values.rememberMe) {
        localStorage.setItem('savedEmail', values.email.trim());
        localStorage.setItem('savedPassword', values.password);
        localStorage.setItem('rememberMe', 'true');
      } else {
        localStorage.removeItem('savedEmail');
        localStorage.removeItem('savedPassword');
        localStorage.removeItem('rememberMe');
      }
      
      navigate("/", { replace: true });
    } catch (e) {
      console.error('Login error:', e);
      setError("root", {
        type: "server",
        message: e instanceof Error ? e.message : "Login failed",
      });
    }
  });
  
  return (
    <AnimatedContent
  distance={100}
  direction="vertical"
  reverse={false}
  duration={1.5}
  ease="power3.out"
  initialOpacity={0}
  animateOpacity
  scale={1}
  threshold={0.1}
  delay={0}
>
    <div className="page">
      <div className="card" style={{ maxWidth: 520, margin: "0 auto" }}>
        <h2>Login</h2>
        <form onSubmit={onSubmit}>
          <div className="row">
            <label>Email</label>
            <input
              autoComplete="email"
              {...register("email", { 
                required: "Email is required",
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: "Invalid email address"
                }
              })}
            />
          </div>
          {errors.email && <div className="error">{errors.email.message}</div>}

          <div className="row">
            <label>Password</label>
            <input
              type="password"
              autoComplete="current-password"
              {...register("password", { required: "Password is required" })}
            />
          </div>
          {errors.password && <div className="error">{errors.password.message}</div>}

          <div className="row" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <label style={{ margin: 0 }}>
              <input
                type="checkbox"
                {...register("rememberMe")}
                style={{ marginRight: '8px' }}
              />
              Remember me
            </label>
          </div>

          {errors.root?.message && <div className="error">{errors.root.message}</div>}

          <div className="actions">
            <Link className="btn" to="/register">
              Create account
            </Link>
            <button className="btn primary" type="submit" disabled={state.loading}>
              {state.loading ? "Signing in…" : "Sign in"}
            </button>
          </div>
        </form>
      </div>
    </div>
    </AnimatedContent>
  );
}

