#!/usr/bin/env bash
# Cloud Shell can expose an installation hint as a successful executable.
set -euo pipefail
umask 077
valid(){
  [[ -x $1 ]] && "$1" version -json 2>/dev/null | jq -es 'length==1 and .[0].terraform_version=="1.12.2"' >/dev/null 2>&1
}
candidate=$(type -P terraform || true)
if valid "$candidate"; then echo "$candidate"; exit 0; fi
dir="$HOME/.local/share/tital/terraform/1.12.2"
if valid "$dir/terraform"; then echo "$dir/terraform"; exit 0; fi
[[ $(uname -sm) == 'Linux x86_64' ]] || { echo 'Install Terraform 1.12.2 for this platform.' >&2; exit 1; }
mkdir -p "$dir"
work=$(mktemp -d "$dir/install.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
echo 'Installing verified Terraform 1.12.2 in user directory...' >&2
curl --proto '=https' --proto-redir '=https' -fsSL --retry 3 --max-time 120 -o "$work/tf.zip" https://releases.hashicorp.com/terraform/1.12.2/terraform_1.12.2_linux_amd64.zip
echo "1eaed12ca41fcfe094da3d76a7e9aa0639ad3409c43be0103ee9f5a1ff4b7437  $work/tf.zip" | sha256sum -c - >&2
unzip -q "$work/tf.zip" terraform -d "$work"
chmod 700 "$work/terraform"
valid "$work/terraform" || { echo 'Invalid Terraform binary' >&2; exit 1; }
mv "$work/terraform" "$dir/terraform"
echo "$dir/terraform"
