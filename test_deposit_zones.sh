#!/bin/bash

# Script de test pour les zones de dépôt (CA7)
# Usage: ./test_deposit_zones.sh

set -e

echo "========================================="
echo "Test des Zones de Dépôt (CA7)"
echo "========================================="
echo ""

BASE_URL="http://localhost:8000"

# 1. Connexion en tant que coordinatrice
echo "1. Connexion en tant que coordinatrice..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "coord@example.com",
    "password": "password123"
  }')

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.access_token')

if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
  echo "❌ Erreur: Impossible de se connecter"
  echo "Réponse: $LOGIN_RESPONSE"
  exit 1
fi

echo "✅ Connexion réussie!"
echo ""

# 2. Lister les templates existants
echo "2. Liste des templates existants..."
TEMPLATES=$(curl -s -X GET "$BASE_URL/deposit-zone-templates" \
  -H "Authorization: Bearer $TOKEN")

echo "Réponse: $TEMPLATES"
echo ""

# 3. Lister les promotions
echo "3. Liste des promotions disponibles..."
PROMOTIONS=$(curl -s -X GET "$BASE_URL/promotions" \
  -H "Authorization: Bearer $TOKEN")

PROMO_ID=$(echo $PROMOTIONS | jq -r '.[0].id // empty')

if [ -z "$PROMO_ID" ]; then
  echo "❌ Aucune promotion trouvée. Créez une promotion d'abord."
  exit 1
fi

echo "✅ Promotion trouvée: ID=$PROMO_ID"
echo ""

# 4. Créer un template de zone
echo "4. Création d'un template de zone..."
CREATE_RESPONSE=$(curl -s -X POST "$BASE_URL/deposit-zone-templates" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"Test Zone Journal Semestre 1\",
    \"description\": \"Zone de test pour les journaux\",
    \"deposit_type\": \"journal\",
    \"promotion_id\": $PROMO_ID
  }")

TEMPLATE_ID=$(echo $CREATE_RESPONSE | jq -r '.id // empty')

if [ -z "$TEMPLATE_ID" ]; then
  echo "❌ Erreur lors de la création du template"
  echo "Réponse: $CREATE_RESPONSE"
  exit 1
fi

echo "✅ Template créé avec succès! ID=$TEMPLATE_ID"
echo ""

# 5. Lister les zones du template
echo "5. Liste des zones du template..."
ZONES=$(curl -s -X GET "$BASE_URL/deposit-zone-templates/$TEMPLATE_ID/zones" \
  -H "Authorization: Bearer $TOKEN")

ZONE_COUNT=$(echo $ZONES | jq '. | length')
echo "✅ $ZONE_COUNT zone(s) créée(s) automatiquement pour les apprentis"
echo ""

# 6. Fermer toutes les zones
echo "6. Fermeture de toutes les zones..."
TOGGLE_RESPONSE=$(curl -s -X POST "$BASE_URL/deposit-zone-templates/$TEMPLATE_ID/toggle-all" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "is_open": false,
    "closure_message": "Zone fermée pour test"
  }')

echo "Réponse: $TOGGLE_RESPONSE"
echo ""

# 7. Vérifier qu'une zone est fermée
if [ "$ZONE_COUNT" -gt 0 ]; then
  ZONE_ID=$(echo $ZONES | jq -r '.[0].id')

  echo "7. Vérification du statut d'une zone (ID=$ZONE_ID)..."
  ZONE_INFO=$(curl -s -X GET "$BASE_URL/deposit-zones/$ZONE_ID" \
    -H "Authorization: Bearer $TOKEN")

  IS_OPEN=$(echo $ZONE_INFO | jq -r '.is_open')

  if [ "$IS_OPEN" = "false" ]; then
    echo "✅ La zone est bien fermée"
  else
    echo "❌ La zone devrait être fermée mais is_open=$IS_OPEN"
  fi
  echo ""
fi

# 8. Ré-ouvrir toutes les zones
echo "8. Réouverture de toutes les zones..."
REOPEN_RESPONSE=$(curl -s -X POST "$BASE_URL/deposit-zone-templates/$TEMPLATE_ID/toggle-all" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "is_open": true,
    "closure_message": null
  }')

echo "Réponse: $REOPEN_RESPONSE"
echo ""

# 9. Supprimer le template (et ses zones)
echo "9. Suppression du template de test..."
DELETE_RESPONSE=$(curl -s -X DELETE "$BASE_URL/deposit-zone-templates/$TEMPLATE_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -w "\nHTTP Status: %{http_code}")

echo "$DELETE_RESPONSE"
echo ""

echo "========================================="
echo "✅ Tests terminés avec succès!"
echo "========================================="
