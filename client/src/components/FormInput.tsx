import type { InputHTMLAttributes } from "react";

const FormInput = (props: InputHTMLAttributes<HTMLInputElement>) => {
  return (
    <input
      {...props}
      className="
        rounded-lg border border-neutral-700 bg-neutral-900 
        px-3 py-2 text-lg text-white 
        placeholder:text-neutral-500 focus:border-neutral-400 focus:outline-none
      "
    />
  );
};

export default FormInput;
