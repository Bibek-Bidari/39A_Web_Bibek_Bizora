import { Link } from "react-router-dom";
import Container from "../layout/Container";
import Button from "../ui/Button";

export default function CallToAction() {
  return (
    <section className="py-16 sm:py-20">
      <Container>
        <div className="rounded-3xl bg-brand-600 px-6 py-12 text-center shadow-lg sm:px-12">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">
            Manage your business. Simplify your work.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-brand-100">
            Create your Bizora business account in under a minute and bring
            your sales, stock, suppliers, and accounts into one organized
            platform.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button as={Link} to="/register" variant="light" className="sm:min-w-44">
              Create business account
            </Button>
            <Button
              as={Link}
              to="/login"
              variant="ghost"
              className="border border-white/40 text-white hover:bg-brand-700 sm:min-w-36"
            >
              Sign in
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
