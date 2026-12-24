const SectionHead = ({ heading, description, as: Tag = "h2", id }) => (
    <div className="section-head" id={id}>
        <Tag className="section-heading" data-heading tabIndex={-1}>{heading}</Tag>
        {description && <p>{description}</p>}
    </div>
)

export default SectionHead
