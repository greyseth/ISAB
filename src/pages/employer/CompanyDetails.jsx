import { useContext, useState } from "react";
import { PopupContext } from "../../providers/PopupProvider";
import LoadingPopup from "../../popups/LoadingPopup";
import ErrorPopup from "../../popups/ErrorPopup";
import SuccessPopup from "../../popups/SuccessPopup";
import request from "../../util/api";
import { toInputDate } from "./helpers";

const popupSize = { width: "fit-content", minWidth: "0px" };

// Company details form. The API can only create a company (no editing yet), so
// once the company exists its details are shown read-only.
export default function CompanyDetails({ company, onSaved }) {
  const { setPopup } = useContext(PopupContext);
  const [form, setForm] = useState(
    company ?? {
      name: "",
      founded_date: "",
      address: "",
      description: "",
      website_url: "",
    },
  );

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const showError = (title, msg) =>
    setPopup({
      title,
      elements: <ErrorPopup params={{ msg }} />,
      ...popupSize,
    });

  const validate = () => {
    if (!form.name.trim()) return "Enter your company name.";
    if (!form.founded_date) return "Enter the date your company was formed.";
    if (new Date(form.founded_date) > new Date())
      return "The date formed can't be in the future.";
    if (!form.address.trim()) return "Enter your company address.";
    if (!form.description.trim()) return "Describe your company.";
    if (
      form.website_url.trim() &&
      !/^https?:\/\//i.test(form.website_url.trim())
    )
      return "The website URL must start with http:// or https://";
    return null;
  };

  const submit = async () => {
    const error = validate();
    if (error) return showError("Please check your details", error);

    setPopup({
      elements: <LoadingPopup />,
      hideHeader: true,
      notDismissable: true,
      ...popupSize,
    });

    const res = await request("POST", "/company", {
      name: form.name.trim(),
      founded_date: form.founded_date,
      address: form.address.trim(),
      description: form.description.trim(),
      website_url: form.website_url.trim(),
    });
    if (res?.error)
      return showError(
        "Couldn't save your company",
        "Something went wrong while saving. Please try again.",
      );

    await onSaved();
    setPopup({
      title: "Saved",
      elements: (
        <SuccessPopup params={{ msg: "Your company details were saved!" }} />
      ),
      ...popupSize,
    });
  };

  const edit = async () => {
    const err = validate();
    if (err) return showError("Please check your details", err);

    setPopup({
      elements: <LoadingPopup />,
      hideHeader: true,
      notDismissable: true,
      ...popupSize,
    });

    const res = await request("PUT", "/company", {
      name: form.name.trim(),
      founded_date: form.founded_date,
      address: form.address.trim(),
      description: form.description.trim(),
      website_url: form.website_url.trim(),
    });
    if (res?.error)
      return showError(
        "Couldn't save your company",
        "Something went wrong while saving. Please try again.",
      );

    await onSaved();
    setPopup({
      title: "Updated",
      elements: (
        <SuccessPopup params={{ msg: "Your company details were updated!" }} />
      ),
      ...popupSize,
    });
  };

  const saved = !!company;
  const value = (key, fromCompany) => (saved ? (fromCompany ?? "") : form[key]);

  return (
    <>
      <h1>Company Details</h1>
      {saved ? (
        <p className="employer-note">
          Your company details have been saved. Editing them isn't available
          yet.
        </p>
      ) : null}

      <fieldset className="employer-fieldset">
        <div className="form-row">
          <input
            placeholder="Company Name"
            aria-label="Company name"
            value={value("name", form?.name)}
            onChange={set("name")}
          />
          <input
            type="date"
            aria-label="Date formed"
            title="Date formed"
            value={value("founded_date", toInputDate(form?.founded_date))}
            onChange={set("founded_date")}
          />
        </div>
        <textarea
          placeholder="Describe your company"
          aria-label="Description"
          value={value("description", form?.description)}
          onChange={set("description")}
        />
        <textarea
          placeholder="Address"
          aria-label="Address"
          value={value("address", form?.address)}
          onChange={set("address")}
        />
        <input
          placeholder="Company Website URL (optional)"
          aria-label="Company website URL"
          value={value("website_url", form?.website_url)}
          onChange={set("website_url")}
        />
      </fieldset>

      {!saved ? (
        <button type="button" className="employer-primary" onClick={submit}>
          Save company details
        </button>
      ) : (
        <button type="button" className="employer-primary`" onClick={edit}>
          Edit Details
        </button>
      )}
    </>
  );
}
