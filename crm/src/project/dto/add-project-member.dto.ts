export class AddProjectMemberDto {
  userId: string;
  role: 'manager' | 'developer' | 'qa';
}
