import { useEffect, useRef, useState } from "react"
import HCaptcha from "@hcaptcha/react-hcaptcha"
import { bridge } from "../edition"
import SectionHead from "./section-head"

const Contact = () => {
    const [sent, setSent] = useState(false)
    const [sending, setSending] = useState(false)
    const [error, setError] = useState(null)
    const [captchaToken, setCaptchaToken] = useState(null)
    const captchaRef = useRef(null)

    // hCaptcha is a third-party script: fetch it only once the form is about to be seen.
    const formRef = useRef(null)
    const [near, setNear] = useState(false)
    useEffect(() => {
        const watch = new IntersectionObserver((entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return
            setNear(true)
            watch.disconnect()
        }, { rootMargin: "500px" })
        watch.observe(formRef.current)
        return () => watch.disconnect()
    }, [])

    const submitHandler = async (event) => {
        event.preventDefault()

        if (!captchaToken) {
            setError("Please complete the captcha before sending.")
            return
        }

        setSending(true)
        setSent(false)
        setError(null)

        const form = event.target
        const payload = Object.fromEntries(new FormData(form))
        payload.access_key = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY
        payload.subject = "New message from your portfolio"
        payload["h-captcha-response"] = captchaToken

        try {
            const response = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(payload),
            })
            const result = await response.json()
            if (!result.success) throw new Error(result.message || "Submission failed")

            setSent(true)
            bridge.world?.act("posted")
            form.reset()
        } catch {
            setError("Something went wrong. Please try again, or email me directly.")
        } finally {
            setSending(false)
            captchaRef.current?.resetCaptcha()
            setCaptchaToken(null)
        }
    }

    return (
        <>
            <SectionHead heading="Send Word" description="For commissions, collaborations, or a considered conversation." />
            <form ref={formRef} onSubmit={submitHandler} className="letter">
                <div className="field">
                    <label htmlFor="c-name">Your name</label>
                    <input id="c-name" name="name" type="text" placeholder="Ada Lovelace" autoComplete="name" required />
                </div>
                <div className="field">
                    <label htmlFor="c-email">Your email</label>
                    <input id="c-email" name="email" type="email" placeholder="ada@analytical.engine" autoComplete="email" required />
                </div>
                <div className="field">
                    <label htmlFor="c-msg">Message</label>
                    <textarea id="c-msg" name="message" rows="4" placeholder="A few lines on what you have in mind…" required></textarea>
                </div>
                <input type="checkbox" name="botcheck" className="hidden" style={{ display: "none" }} tabIndex="-1" autoComplete="off" />
                <div className="min-h-[78px]">
                    {near && <HCaptcha
                        ref={captchaRef}
                        sitekey="50b2fe65-b00b-4b9e-ad62-3ba471098be2"
                        reCaptchaCompat={false}
                        theme="light"
                        onVerify={setCaptchaToken}
                        onExpire={() => setCaptchaToken(null)}
                        onError={() => setCaptchaToken(null)}
                    />}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                    <button className="btn btn--solid" type="submit" disabled={sending}>{sending ? "Sending…" : "Seal and send"}</button>
                    <p role="status" className="italic">
                        {sent && <span className="text-status-positive">Your message has been entered into the post.</span>}
                        {error && <span className="text-oxblood-600">{error}</span>}
                    </p>
                </div>
            </form>
        </>
    )
}

export default Contact
