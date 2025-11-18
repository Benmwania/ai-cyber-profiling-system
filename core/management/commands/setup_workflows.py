from django.core.management.base import BaseCommand
from django.contrib.auth.models import Group
from core.models import User
from django.contrib.auth.hashers import make_password

class Command(BaseCommand):
    help = 'Setup workflow system with test users - UPDATED FOR 3 ROLES'
    
    def handle(self, *args, **options):
        # Create groups - UPDATED: Only 3 roles now
        groups = ['INVESTIGATOR', 'ANALYST', 'ADMIN']
        for group_name in groups:
            Group.objects.get_or_create(name=group_name)
            self.stdout.write(self.style.SUCCESS(f'✓ Created group: {group_name}'))
        
        # Create test users for each role - UPDATED: Only 3 roles
        test_users = [
            ('investigator1', 'INVESTIGATOR', 'John', 'Doe'),
            ('analyst1', 'ANALYST', 'Mike', 'Johnson'),
            ('admin1', 'ADMIN', 'System', 'Admin'),
        ]
        
        for username, role, first_name, last_name in test_users:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    'first_name': first_name,
                    'last_name': last_name,
                    'email': f'{username}@cyberprofiler.com',
                    'password': make_password('password123'),
                    'is_active': True
                }
            )
            
            if created:
                group = Group.objects.get(name=role)
                user.groups.add(group)
                self.stdout.write(self.style.SUCCESS(f'✓ Created user: {username} ({role})'))
        
        self.stdout.write(self.style.SUCCESS('\n🎯 Workflow system setup completed!'))
        self.stdout.write(self.style.SUCCESS('Test users created with password: password123'))