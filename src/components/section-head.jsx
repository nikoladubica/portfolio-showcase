const SectionHead = ({ heading, description, as: Tag = "h2", id }) => (
    <div className="mb-5" id={id}>
        <Tag className="section-heading" data-heading tabIndex={-1}>{heading}</Tag>
        {description && <p className="font-serif italic text-md text-ink-600 leading-snug mt-2">{description}</p>}
    </div>
)

export default SectionHead
