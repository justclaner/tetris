import type { InputHTMLAttributes } from "react";

const FormInput = (props: InputHTMLAttributes<HTMLInputElement>) => {
  return <input {...props} className="text-input" />;
};

export default FormInput;
