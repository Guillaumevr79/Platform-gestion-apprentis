"""
Modèles d'emails HTML pour les notifications.
"""

def get_email_templates():
    """Retourne les modèles d'emails HTML"""
    return {
        "journal_submitted": {
            "subject": "SIGL - Nouveau journal de formation soumis",
            "html": """
            <h2>Nouveau journal de formation</h2>
            <p>Bonjour <strong>{recipient_name}</strong>,</p>
            <p>L'apprenti <strong>{apprenti_name}</strong> a soumis un nouveau journal de formation.</p>
            <p><strong>Titre du journal :</strong> {journal_title}</p>
            <p><strong>Date de soumission :</strong> {submission_date}</p>
            <p>
                <a href="{dashboard_link}" style="background-color: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                    Consulter le journal
                </a>
            </p>
            <p>Cordialement,<br>L'équipe SIGL</p>
            """
        },
        "deliverable_submitted": {
            "subject": "SIGL - Nouveau livrable soumis",
            "html": """
            <h2>Nouveau livrable soumis</h2>
            <p>Bonjour <strong>{recipient_name}</strong>,</p>
            <p>L'apprenti <strong>{apprenti_name}</strong> a soumis un nouveau livrable.</p>
            <p><strong>Titre du livrable :</strong> {deliverable_title}</p>
            <p><strong>Date de soumission :</strong> {submission_date}</p>
            <p>
                <a href="{dashboard_link}" style="background-color: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                    Consulter le livrable
                </a>
            </p>
            <p>Cordialement,<br>L'équipe SIGL</p>
            """
        },
        "journal_deadline_approaching": {
            "subject": "SIGL - Rappel : Délai d'expiration du journal approche",
            "html": """
            <h2>Rappel : Délai d'expiration approche</h2>
            <p>Bonjour <strong>{recipient_name}</strong>,</p>
            <p>Le journal de formation <strong>{journal_title}</strong> expire dans <strong>{days_remaining}</strong> jour(s).</p>
            <p><strong>Date limite :</strong> {deadline_date}</p>
            <p>Veuillez soumettre votre journal avant la date limite.</p>
            <p>
                <a href="{dashboard_link}" style="background-color: #ff6b6b; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                    Soumettre le journal
                </a>
            </p>
            <p>Cordialement,<br>L'équipe SIGL</p>
            """
        },
        "deposit_zone_deadline_approaching": {
            "subject": "SIGL - Rappel : Délai de dépôt approche",
            "html": """
            <h2>Rappel : Délai de dépôt approche</h2>
            <p>Bonjour <strong>{recipient_name}</strong>,</p>
            <p>La zone de dépôt <strong>{zone_title}</strong> expire dans <strong>{days_remaining}</strong> jour(s).</p>
            <p><strong>Date limite :</strong> {deadline_date}</p>
            <p>Veuillez effectuer votre dépôt avant la date limite.</p>
            <p>
                <a href="{dashboard_link}" style="background-color: #ff6b6b; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                    Accéder aux zones de dépôt
                </a>
            </p>
            <p>Cordialement,<br>L'équipe SIGL</p>
            """
        },
        "comment_added": {
            "subject": "SIGL - Nouveau commentaire sur votre {document_type}",
            "html": """
            <h2>Nouveau commentaire reçu</h2>
            <p>Bonjour <strong>{recipient_name}</strong>,</p>
            <p><strong>{author_name}</strong> a ajouté un commentaire sur votre {document_type} <strong>{document_title}</strong>.</p>
            <p><strong>Commentaire :</strong></p>
            <blockquote style="border-left: 3px solid #667eea; padding-left: 10px; margin: 10px 0;">
                {comment_content}
            </blockquote>
            <p>
                <a href="{dashboard_link}" style="background-color: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                    Répondre au commentaire
                </a>
            </p>
            <p>Cordialement,<br>L'équipe SIGL</p>
            """
        },
        "evaluation_received": {
            "subject": "SIGL - Vous avez reçu une nouvelle évaluation",
            "html": """
            <h2>Nouvelle évaluation reçue</h2>
            <p>Bonjour <strong>{recipient_name}</strong>,</p>
            <p>Vous avez reçu une nouvelle évaluation de <strong>{evaluator_name}</strong>.</p>
            <p><strong>Score :</strong> {score}/20</p>
            <p><strong>Date :</strong> {evaluation_date}</p>
            <p>
                <a href="{dashboard_link}" style="background-color: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                    Consulter votre évaluation
                </a>
            </p>
            <p>Cordialement,<br>L'équipe SIGL</p>
            """
        },
        "apprenti_assigned": {
            "subject": "SIGL - Nouvel apprenti assigné",
            "html": """
            <h2>Nouvel apprenti assigné</h2>
            <p>Bonjour <strong>{recipient_name}</strong>,</p>
            <p>L'apprenti <strong>{apprenti_name}</strong> ({apprenti_email}) a été assigné à votre suivi.</p>
            <p><strong>Promotion :</strong> {promotion_name}</p>
            <p><strong>Entreprise :</strong> {entreprise_name}</p>
            <p>
                <a href="{dashboard_link}" style="background-color: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
                    Accéder au tableau de bord
                </a>
            </p>
            <p>Cordialement,<br>L'équipe SIGL</p>
            """
        },
    }


def render_email_template(template_type, **kwargs):
    """
    Rend un modèle d'email avec les variables fournies.
    
    Args:
        template_type: Type d'email (clé dans get_email_templates())
        **kwargs: Variables à substituer dans le modèle
    
    Returns:
        dict: {'subject': '...', 'html': '...'}
    """
    templates = get_email_templates()
    
    if template_type not in templates:
        raise ValueError(f"Template email inconnu: {template_type}")
    
    template = templates[template_type]
    
    # Remplacer les variables dans le sujet et le contenu HTML
    subject = template["subject"].format(**kwargs)
    html = template["html"].format(**kwargs)
    
    return {
        "subject": subject,
        "html": html
    }
