import { useMutation } from "@apollo/client/react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { REGISTER } from "../graphql/auth";

type FormValues = {
  name: string;
  email: string;
  password: string;
};

export function RegisterPage() {
  const navigate = useNavigate();
  const [registerUser, state] = useMutation(REGISTER);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const res = await registerUser({ variables: values });
      const token = (res.data as { register?: { token?: string } } | undefined)
        ?.register?.token;
      if (!token) throw new Error("Registration failed");
      localStorage.setItem("token", token);
      navigate("/", { replace: true });
    } catch (e) {
      setError("root", {
        type: "server",
        message: e instanceof Error ? e.message : "Registration failed",
      });
    }
  });

  return (
    <div className="page">
      <div className="card" style={{ maxWidth: 520, margin: "0 auto" }}>
        <h2>Create account</h2>
        <form onSubmit={onSubmit}>
          <div className="row">
            <label>Name</label>
            <input {...register("name", { required: "Name is required" })} />
          </div>
          {errors.name && <div className="error">{errors.name.message}</div>}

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
              autoComplete="new-password"
              {...register("password", {
                required: "Password is required",
                minLength: { value: 6, message: "Min 6 characters" },
              })}
            />
          </div>
          {errors.password && <div className="error">{errors.password.message}</div>}

          {errors.root?.message && <div className="error">{errors.root.message}</div>}

          <div className="actions">
            <Link className="btn" to="/login">
              Back to login
            </Link>
            <button className="btn primary" type="submit" disabled={state.loading}>
              {state.loading ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

